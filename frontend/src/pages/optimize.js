// frontend/src/pages/Optimize.js
import React, { useState, useEffect } from 'react';
import {
  Box, Heading, VStack, HStack, Card, CardBody, CardHeader, Button, Text, Badge,
  Select, SimpleGrid, Stat, StatLabel, StatNumber, StatHelpText, Progress, List, ListItem,
  ListIcon, useToast, Alert, AlertIcon, Grid, GridItem, Icon, Flex, Divider, Tabs, TabList, TabPanels, Tab, TabPanel,
  Spinner, Accordion, AccordionItem, AccordionButton, AccordionPanel, AccordionIcon
} from '@chakra-ui/react';
import API_URL from '../config';
import { 
  FiZap, FiUsers, FiTarget, FiCheckCircle, FiAlertTriangle, FiTrendingUp, FiActivity,
  FiBarChart, FiStar, FiArrowRight, FiMessageSquare, FiThumbsUp, FiClock, FiAward,
  FiSettings, FiPlay, FiPause, FiRefreshCw
} from 'react-icons/fi';

export default function Optimize() {
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [optimizationResult, setOptimizationResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [constraints, setConstraints] = useState({});
  const toast = useToast();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [projectsRes, employeesRes] = await Promise.all([
        fetch(`${API_URL}/projects/`),
        fetch(`${API_URL}/employees/`)
      ]);
      
      const projectsData = await projectsRes.json();
      const employeesData = await employeesRes.json();
      
      setProjects(projectsData);
      setEmployees(employeesData);
      
      if (projectsData.length > 0) {
        setSelectedProject(projectsData[0].id);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: "Error",
        description: "Failed to load projects and employees",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const handleOptimize = async () => {
    if (!selectedProject) {
      toast({
        title: "Warning",
        description: "Please select a project first",
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/optimize/${selectedProject}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(constraints),
      });

      if (response.ok) {
        const result = await response.json();
        setOptimizationResult(result);
        toast({
          title: "Team suggestion ready",
          description: "Review gaps and accept to create the team.",
          status: "success",
          duration: 3000,
          isClosable: true,
        });
      } else {
        const errorData = await response.json();
        throw new Error(errorData.detail || `HTTP ${response.status}: Optimization failed`);
      }
    } catch (error) {
      console.error('Error during optimization:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to optimize team. Please check your project setup and try again.",
        status: "error",
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async () => {
    if (!selectedProject || !optimizationResult) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/optimize/${selectedProject}/accept`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          team_name: optimizationResult.team_name,
          members: optimizationResult.members
        })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `HTTP ${res.status} saving team`);
      }
      const data = await res.json();
      toast({
        title: "Team created",
        description: `Saved team with id ${data.team_id}`,
        status: "success",
        duration: 3000,
        isClosable: true,
      });
    } catch (e) {
      toast({
        title: "Save failed",
        description: e.message,
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    } finally {
      setSaving(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'green';
    if (score >= 60) return 'yellow';
    return 'red';
  };

  const getScoreIcon = (score) => {
    if (score >= 80) return FiTrendingUp;
    if (score >= 60) return FiActivity;
    return FiAlertTriangle;
  };

  const getUniqueRequiredSkillCount = (project) => {
    if (!Array.isArray(project?.required_roles)) {
      return 0;
    }

    const uniqueSkills = new Set();
    project.required_roles.forEach((role) => {
      if (Array.isArray(role?.skills) && role.skills.length > 0) {
        role.skills.forEach((skill) => {
          if (skill?.trim()) {
            uniqueSkills.add(skill.trim().toLowerCase());
          }
        });
      }
    });

    return uniqueSkills.size;
  };

  const selectedProjectData = projects.find(p => p.id === selectedProject);

  return (
    <Box>
      <VStack spacing={6} align="stretch">
        {/* Header */}
        <Box>
          <Heading size="2xl" color="gray.800" mb={2}>
            Team Optimization
          </Heading>
          <Text color="gray.600" fontSize="lg">
            AI-powered team formation with advanced constraints and analytics
          </Text>
        </Box>

        {/* Project Selection & Controls */}
        <Card>
          <CardBody>
            <VStack spacing={4} align="stretch">
              <HStack justify="space-between" align="center">
                <VStack align="flex-start" spacing={1}>
                  <Text fontWeight="semibold" color="gray.700">Select Project</Text>
                  <Text fontSize="sm" color="gray.500">
                    Choose a project to optimize team formation
                  </Text>
                </VStack>
                <Select
                  value={selectedProject}
                  onChange={(e) => setSelectedProject(e.target.value)}
                  maxW="300px"
                  bg="white"
                >
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </Select>
              </HStack>

              {selectedProjectData && (
                <Card bg="blue.50" border="1px solid" borderColor="blue.200">
                  <CardBody>
                    <HStack justify="space-between" align="center">
                      <VStack align="flex-start" spacing={1}>
                        <Text fontWeight="semibold" color="blue.800">
                          {selectedProjectData.name}
                        </Text>
                        <Text fontSize="sm" color="blue.600">
                          {selectedProjectData.description}
                        </Text>
                        <HStack spacing={2}>
                          <Badge colorScheme="blue" variant="subtle">
                            {selectedProjectData.required_roles?.length || 0} roles
                          </Badge>
                          <Badge colorScheme="purple" variant="subtle">
                            {getUniqueRequiredSkillCount(selectedProjectData)} required skills
                          </Badge>
                          <Badge colorScheme="green" variant="subtle">
                            {employees.length} available employees
                          </Badge>
                        </HStack>
                        <Text fontSize="xs" color="blue.700" mt={1}>
                          Optimization now matches employees by required skills first, and only uses the role title as a fallback when no skills are listed.
                        </Text>
                      </VStack>
                      <Button
                        leftIcon={<Icon as={FiPlay} />}
                        colorScheme="pueblo"
                        size="lg"
                        onClick={handleOptimize}
                        isLoading={loading}
                        loadingText="Optimizing..."
                        _hover={{
                          transform: "translateY(-1px)",
                          boxShadow: "lg"
                        }}
                        transition="all 0.2s"
                      >
                        Start Optimization
                      </Button>
                    </HStack>

                    {selectedProjectData.required_roles?.length > 0 && (
                      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3} mt={4}>
                        {selectedProjectData.required_roles.map((role, index) => (
                          <Box
                            key={`${role.role || 'role'}-${index}`}
                            bg="whiteAlpha.800"
                            border="1px solid"
                            borderColor="blue.100"
                            borderRadius="lg"
                            p={3}
                          >
                            <HStack justify="space-between" align="start" mb={2}>
                              <Text fontWeight="semibold" color="blue.900">
                                {role.role || `Role ${index + 1}`}
                              </Text>
                              {role.experience_level && (
                                <Badge colorScheme="orange" variant="subtle">
                                  {role.experience_level}
                                </Badge>
                              )}
                            </HStack>
                            <Text fontSize="xs" color="blue.700" mb={2}>
                              Required Skills
                            </Text>
                            <HStack spacing={2} wrap="wrap">
                              {Array.isArray(role.skills) && role.skills.length > 0 ? (
                                role.skills.map((skill) => (
                                  <Badge key={`${role.role}-${skill}`} colorScheme="blue" variant="solid">
                                    {skill}
                                  </Badge>
                                ))
                              ) : (
                                <Badge colorScheme="gray" variant="subtle">
                                  No explicit skills listed
                                </Badge>
                              )}
                            </HStack>
                          </Box>
                        ))}
                      </SimpleGrid>
                    )}
                  </CardBody>
                </Card>
              )}
            </VStack>
          </CardBody>
        </Card>


        {/* Optimization Results */}
        {optimizationResult && (
          <Card>
            <CardHeader>
              <HStack justify="space-between">
                <HStack>
                  <Icon as={FiSettings} color="pueblo.500" boxSize={6} />
                  <Heading size="md" color="gray.800">AI Team Suggestion</Heading>
                </HStack>
                <Button colorScheme="green" onClick={handleAccept} isLoading={saving}>
                  Accept & Create Team
                </Button>
              </HStack>
            </CardHeader>
            <CardBody>
              <VStack align="stretch" spacing={6}>
                <Box>
                  <Heading size="sm" mb={2} color="gray.700">Suggested Members</Heading>
                  <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                    {optimizationResult.members?.map((m, idx) => (
                      <Card key={`${m.employee_id}-${idx}`} variant="outline">
                        <CardBody>
                          <VStack align="start" spacing={1}>
                            <Text fontWeight="bold">{m.name}</Text>
                            <Badge colorScheme="purple">{m.role}</Badge>
                            <Text fontSize="sm" color="gray.600">
                              Match: {(m.match_score * 100).toFixed(0)}%
                            </Text>
                            <HStack wrap="wrap">
                              {m.matched_skills?.map((s) => (
                                <Badge key={s} colorScheme="blue" variant="subtle">{s}</Badge>
                              ))}
                            </HStack>
                          </VStack>
                        </CardBody>
                      </Card>
                    ))}
                  </SimpleGrid>
                </Box>

                {optimizationResult.gaps?.length > 0 && (
                  <Box>
                    <Heading size="sm" mb={2} color="gray.700">Gaps Detected</Heading>
                    <VStack align="stretch" spacing={2}>
                      {optimizationResult.gaps.map((g, i) => (
                        <Card key={i} variant="outline">
                          <CardBody>
                            <HStack justify="space-between" align="start">
                              <VStack align="start" spacing={1}>
                                <Badge colorScheme="red">{g.role}</Badge>
                                <Text fontSize="sm" color="gray.600">{g.reason}</Text>
                              </VStack>
                              <HStack wrap="wrap">
                                {g.suggested_skills?.map((s) => (
                                  <Badge key={s} colorScheme="orange" variant="subtle">{s}</Badge>
                                ))}
                              </HStack>
                            </HStack>
                          </CardBody>
                        </Card>
                      ))}
                    </VStack>
                  </Box>
                )}

                {optimizationResult.ideas?.length > 0 && (
                  <Box>
                    <Heading size="sm" mb={2} color="gray.700">AI Ideas</Heading>
                    <List spacing={2}>
                      {optimizationResult.ideas.map((idea, i) => (
                        <ListItem key={i}>
                          <HStack>
                            <ListIcon as={FiStar} color="pueblo.500" />
                            <Text>{idea}</Text>
                          </HStack>
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}
              </VStack>
            </CardBody>
          </Card>
        )}

        {loading && (
          <Card>
            <CardBody>
              <VStack spacing={4} py={8}>
                <Spinner size="xl" color="pueblo.500" />
                <Text color="gray.600" fontSize="lg">
                  Optimizing your team...
                </Text>
                <Text color="gray.500" fontSize="sm" textAlign="center">
                  Analyzing skills, workload balance, and team chemistry to create the perfect team
                </Text>
              </VStack>
            </CardBody>
          </Card>
        )}
      </VStack>
    </Box>
  );
}
