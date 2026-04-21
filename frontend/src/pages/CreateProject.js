import React, { useEffect, useState } from 'react';
import {
  Alert,
  AlertIcon,
  Badge,
  Box,
  Button,
  Card,
  CardBody,
  CardHeader,
  Divider,
  FormControl,
  FormLabel,
  HStack,
  Heading,
  Icon,
  Input,
  Select,
  SimpleGrid,
  Spinner,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Text,
  Textarea,
  VStack,
  useToast,
} from '@chakra-ui/react';
import {
  FiArrowRight,
  FiCheck,
  FiEdit2,
  FiLock,
  FiPlus,
  FiSettings,
  FiStar,
  FiTarget,
  FiUsers,
  FiTrash2,
} from 'react-icons/fi';

import API_URL from '../config';

function getEmptyProjectForm() {
  return {
    name: '',
    description: '',
    required_roles: [],
    timeline: '',
    budget: '',
    priority: 'medium',
    department: '',
    constraints: '',
  };
}

function projectToFormData(project) {
  return {
    name: project?.name || '',
    description: project?.description || '',
    required_roles: Array.isArray(project?.required_roles)
      ? project.required_roles.map((role) => ({
          role: role.role || '',
          description: role.description || '',
          skills: Array.isArray(role.skills) ? role.skills : [],
          experience_level: role.experience_level || 'mid',
        }))
      : [],
    timeline: project?.timeline || '',
    budget: project?.budget || '',
    priority: project?.priority || 'medium',
    department: project?.department || '',
    constraints: project?.constraints || '',
  };
}

function getAuthHeaders(token) {
  return token
    ? {
        Authorization: `Bearer ${token}`,
      }
    : {};
}

function ProjectForm({ formData, setFormData, loading, onSubmit, submitLabel, onDelete, loadingDelete }) {
  const addRole = () => {
    setFormData((prev) => ({
      ...prev,
      required_roles: [
        ...prev.required_roles,
        { role: '', description: '', skills: [], experience_level: 'mid' },
      ],
    }));
  };

  const updateRole = (index, field, value) => {
    setFormData((prev) => ({
      ...prev,
      required_roles: prev.required_roles.map((role, roleIndex) =>
        roleIndex === index ? { ...role, [field]: value } : role
      ),
    }));
  };

  const removeRole = (index) => {
    setFormData((prev) => ({
      ...prev,
      required_roles: prev.required_roles.filter((_, roleIndex) => roleIndex !== index),
    }));
  };

  const addSkill = (roleIndex) => {
    setFormData((prev) => ({
      ...prev,
      required_roles: prev.required_roles.map((role, index) =>
        index === roleIndex ? { ...role, skills: [...(role.skills || []), ''] } : role
      ),
    }));
  };

  const updateSkill = (roleIndex, skillIndex, value) => {
    setFormData((prev) => ({
      ...prev,
      required_roles: prev.required_roles.map((role, index) =>
        index === roleIndex
          ? {
              ...role,
              skills: (role.skills || []).map((skill, currentSkillIndex) =>
                currentSkillIndex === skillIndex ? value : skill
              ),
            }
          : role
      ),
    }));
  };

  const removeSkill = (roleIndex, skillIndex) => {
    setFormData((prev) => ({
      ...prev,
      required_roles: prev.required_roles.map((role, index) =>
        index === roleIndex
          ? {
              ...role,
              skills: (role.skills || []).filter((_, currentSkillIndex) => currentSkillIndex !== skillIndex),
            }
          : role
      ),
    }));
  };

  return (
    <form onSubmit={onSubmit}>
      <VStack spacing={6}>
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6} w="full">
          <FormControl isRequired>
            <FormLabel color="gray.700" fontWeight="medium">
              Project Name
            </FormLabel>
            <Input
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Enter project name"
              bg="white"
              _focus={{
                borderColor: 'pueblo.500',
                boxShadow: '0 0 0 1px var(--chakra-colors-pueblo-500)',
              }}
            />
          </FormControl>

          <FormControl isRequired>
            <FormLabel color="gray.700" fontWeight="medium">
              Department
            </FormLabel>
            <Select
              value={formData.department}
              onChange={(e) => setFormData((prev) => ({ ...prev, department: e.target.value }))}
              placeholder="Select department"
              bg="white"
              _focus={{
                borderColor: 'pueblo.500',
                boxShadow: '0 0 0 1px var(--chakra-colors-pueblo-500)',
              }}
            >
              <option value="Engineering">Engineering</option>
              <option value="Design">Design</option>
              <option value="Marketing">Marketing</option>
              <option value="Sales">Sales</option>
              <option value="HR">HR</option>
              <option value="Finance">Finance</option>
            </Select>
          </FormControl>
        </SimpleGrid>

        <FormControl isRequired>
          <FormLabel color="gray.700" fontWeight="medium">
            Description
          </FormLabel>
          <Textarea
            value={formData.description}
            onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Describe your project goals, objectives, and requirements..."
            rows={4}
            bg="white"
            _focus={{
              borderColor: 'pueblo.500',
              boxShadow: '0 0 0 1px var(--chakra-colors-pueblo-500)',
            }}
          />
        </FormControl>

        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={6} w="full">
          <FormControl>
            <FormLabel color="gray.700" fontWeight="medium">
              Timeline
            </FormLabel>
            <Input
              value={formData.timeline}
              onChange={(e) => setFormData((prev) => ({ ...prev, timeline: e.target.value }))}
              placeholder="e.g., 3 months"
              bg="white"
            />
          </FormControl>

          <FormControl>
            <FormLabel color="gray.700" fontWeight="medium">
              Budget
            </FormLabel>
            <Input
              value={formData.budget}
              onChange={(e) => setFormData((prev) => ({ ...prev, budget: e.target.value }))}
              placeholder="e.g., $50,000"
              bg="white"
            />
          </FormControl>

          <FormControl>
            <FormLabel color="gray.700" fontWeight="medium">
              Priority
            </FormLabel>
            <Select
              value={formData.priority}
              onChange={(e) => setFormData((prev) => ({ ...prev, priority: e.target.value }))}
              bg="white"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </Select>
          </FormControl>
        </SimpleGrid>

        <FormControl>
          <FormLabel color="gray.700" fontWeight="medium">
            Constraints
          </FormLabel>
          <Textarea
            value={formData.constraints}
            onChange={(e) => setFormData((prev) => ({ ...prev, constraints: e.target.value }))}
            placeholder="Optional team constraints, hard requirements, or preferences..."
            rows={3}
            bg="white"
          />
        </FormControl>

        <Box w="full">
          <HStack justify="space-between" mb={4}>
            <Text fontWeight="semibold" color="gray.700">
              Required Roles
            </Text>
            <Button leftIcon={<Icon as={FiPlus} />} size="sm" variant="outline" colorScheme="pueblo" onClick={addRole}>
              Add Role
            </Button>
          </HStack>

          <VStack spacing={4} align="stretch">
            {formData.required_roles.map((role, roleIndex) => (
              <Card key={roleIndex} variant="outline" borderColor="gray.200">
                <CardBody>
                  <VStack spacing={4} align="stretch">
                    <HStack justify="space-between">
                      <Text fontWeight="medium" color="gray.700">
                        Role {roleIndex + 1}
                      </Text>
                      <Button size="sm" variant="ghost" colorScheme="red" onClick={() => removeRole(roleIndex)}>
                        Remove
                      </Button>
                    </HStack>

                    <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                      <FormControl isRequired>
                        <FormLabel fontSize="sm" color="gray.600">
                          Role Title
                        </FormLabel>
                        <Input
                          value={role.role}
                          onChange={(e) => updateRole(roleIndex, 'role', e.target.value)}
                          placeholder="e.g., Frontend Developer"
                          size="sm"
                          bg="white"
                        />
                        <Text fontSize="xs" color="gray.500" mt={1}>
                          Use this as the job label, like Frontend Developer or Backend Developer.
                        </Text>
                      </FormControl>

                      <FormControl>
                        <FormLabel fontSize="sm" color="gray.600">
                          Experience Level
                        </FormLabel>
                        <Select
                          value={role.experience_level || 'mid'}
                          onChange={(e) => updateRole(roleIndex, 'experience_level', e.target.value)}
                          size="sm"
                          bg="white"
                        >
                          <option value="junior">Junior</option>
                          <option value="mid">Mid-level</option>
                          <option value="senior">Senior</option>
                          <option value="lead">Lead</option>
                        </Select>
                      </FormControl>
                    </SimpleGrid>

                    <FormControl>
                      <FormLabel fontSize="sm" color="gray.600">
                        Role Description
                      </FormLabel>
                      <Textarea
                        value={role.description || ''}
                        onChange={(e) => updateRole(roleIndex, 'description', e.target.value)}
                        placeholder="What should this role own?"
                        rows={2}
                        size="sm"
                        bg="white"
                      />
                    </FormControl>

                    <Box>
                      <HStack justify="space-between" mb={2}>
                        <FormLabel fontSize="sm" color="gray.600" mb={0}>
                          Required Skills
                        </FormLabel>
                        <Button size="xs" variant="ghost" colorScheme="blue" onClick={() => addSkill(roleIndex)}>
                          Add Skill
                        </Button>
                      </HStack>
                      <Text fontSize="xs" color="gray.500" mb={2}>
                        Add the actual technologies here, like HTML, CSS, React, Python, or Django. Optimization matches these skills first.
                      </Text>
                      <VStack spacing={2} align="stretch">
                        {(role.skills || []).map((skill, skillIndex) => (
                          <HStack key={skillIndex}>
                            <Input
                              value={skill}
                              onChange={(e) => updateSkill(roleIndex, skillIndex, e.target.value)}
                              placeholder="e.g., React, TypeScript"
                              size="sm"
                              bg="white"
                            />
                            <Button
                              size="sm"
                              variant="ghost"
                              colorScheme="red"
                              onClick={() => removeSkill(roleIndex, skillIndex)}
                            >
                              Remove
                            </Button>
                          </HStack>
                        ))}
                      </VStack>
                    </Box>
                  </VStack>
                </CardBody>
              </Card>
            ))}
          </VStack>
        </Box>

        <HStack w="full" spacing={4}>
          <Button
            type="submit"
            colorScheme="pueblo"
            size="lg"
            flex={1}
            isLoading={loading}
            loadingText={submitLabel}
            rightIcon={<Icon as={FiArrowRight} />}
            _hover={{
              transform: 'translateY(-1px)',
              boxShadow: 'lg',
            }}
            transition="all 0.2s"
          >
            {submitLabel}
          </Button>
          {onDelete && (
            <Button
              colorScheme="red"
              variant="outline"
              size="lg"
              onClick={onDelete}
              isLoading={loadingDelete}
              rightIcon={<Icon as={FiTrash2} />}
              _hover={{
                bg: "red.50",
                transform: 'translateY(-1px)',
                boxShadow: 'lg',
              }}
              transition="all 0.2s"
            >
              Delete
            </Button>
          )}
        </HStack>
      </VStack>
    </form>
  );
}

export default function CreateProject() {
  const [tabIndex, setTabIndex] = useState(0);
  const [createFormData, setCreateFormData] = useState(getEmptyProjectForm());
  const [editFormData, setEditFormData] = useState(getEmptyProjectForm());
  const [myProjects, setMyProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [loadingCreate, setLoadingCreate] = useState(false);
  const [loadingUpdate, setLoadingUpdate] = useState(false);
  const [loadingDelete, setLoadingDelete] = useState(false);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const toast = useToast();

  const token = localStorage.getItem('token');
  const isAuthenticated = Boolean(token);

  useEffect(() => {
    if (!isAuthenticated) {
      setMyProjects([]);
      setSelectedProjectId('');
      setEditFormData(getEmptyProjectForm());
      return;
    }

    fetchMyProjects();
  }, [isAuthenticated]);

  useEffect(() => {
    const selectedProject = myProjects.find((project) => project.id === selectedProjectId);
    if (selectedProject) {
      setEditFormData(projectToFormData(selectedProject));
    } else if (myProjects.length === 0) {
      setEditFormData(getEmptyProjectForm());
    }
  }, [myProjects, selectedProjectId]);

  const getErrorMessage = async (response, fallbackMessage) => {
    try {
      const errorData = await response.json();
      return errorData?.detail || fallbackMessage;
    } catch {
      return fallbackMessage;
    }
  };

  const fetchMyProjects = async () => {
    setLoadingProjects(true);
    try {
      const response = await fetch(`${API_URL}/projects/mine`, {
        headers: {
          ...getAuthHeaders(token),
        },
      });

      if (!response.ok) {
        throw new Error(await getErrorMessage(response, 'Failed to load your projects'));
      }

      const data = await response.json();
      setMyProjects(Array.isArray(data) ? data : []);
      if (Array.isArray(data) && data.length > 0) {
        setSelectedProjectId((currentId) => {
          const stillExists = data.some((project) => project.id === currentId);
          return stillExists ? currentId : data[0].id;
        });
      } else {
        setSelectedProjectId('');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to load your projects',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setLoadingProjects(false);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();

    if (!isAuthenticated) {
      toast({
        title: 'Login Required',
        description: 'Please log in before creating a project.',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setLoadingCreate(true);

    try {
      const response = await fetch(`${API_URL}/projects/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(token),
        },
        body: JSON.stringify(createFormData),
      });

      if (!response.ok) {
        throw new Error(await getErrorMessage(response, 'Failed to create project'));
      }

      const data = await response.json();
      toast({
        title: 'Success',
        description: 'Project created successfully.',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
      setCreateFormData(getEmptyProjectForm());
      setTabIndex(1);
      await fetchMyProjects();
      if (data?.id) {
        setSelectedProjectId(data.id);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create project',
        status: 'error',
        duration: 4000,
        isClosable: true,
      });
    } finally {
      setLoadingCreate(false);
    }
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();

    if (!isAuthenticated) {
      toast({
        title: 'Login Required',
        description: 'Please log in before editing a project.',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (!selectedProjectId) {
      toast({
        title: 'No Project Selected',
        description: 'Choose one of your projects before editing.',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setLoadingUpdate(true);

    try {
      const response = await fetch(`${API_URL}/projects/${selectedProjectId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(token),
        },
        body: JSON.stringify(editFormData),
      });

      if (!response.ok) {
        throw new Error(await getErrorMessage(response, 'Failed to update project'));
      }

      const data = await response.json();
      toast({
        title: 'Success',
        description: 'Project updated successfully.',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
      await fetchMyProjects();
      if (data?.id) {
        setSelectedProjectId(data.id);
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update project',
        status: 'error',
        duration: 4000,
        isClosable: true,
      });
    } finally {
      setLoadingUpdate(false);
    }
  };

  const handleDeleteSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!isAuthenticated || !selectedProjectId) return;
    
    if (!window.confirm('Are you sure you want to delete this project? This cannot be undone.')) {
      return;
    }

    setLoadingDelete(true);
    try {
      const response = await fetch(`${API_URL}/projects/${selectedProjectId}`, {
        method: 'DELETE',
        headers: {
          ...getAuthHeaders(token),
        },
      });

      if (!response.ok) {
        throw new Error(await getErrorMessage(response, 'Failed to delete project'));
      }

      toast({
        title: 'Success',
        description: 'Project deleted successfully.',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
      await fetchMyProjects();
    } catch (error) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete project',
        status: 'error',
        duration: 4000,
        isClosable: true,
      });
    } finally {
      setLoadingDelete(false);
    }
  };

  const projectTypes = [
    {
      icon: FiUsers,
      color: 'blue.500',
      title: 'Team Project',
      description: 'Collaborative project requiring multiple team members.',
    },
    {
      icon: FiTarget,
      color: 'green.500',
      title: 'Strategic Initiative',
      description: 'High-impact project with clear ownership and delivery goals.',
    },
    {
      icon: FiSettings,
      color: 'purple.500',
      title: 'Technical Implementation',
      description: 'Delivery-focused work with technical and role-specific needs.',
    },
  ];

  return (
    <Box>
      <VStack spacing={6} align="stretch">
        <Box>
          <Heading size="2xl" color="gray.800" mb={2}>
            Project Workspace
          </Heading>
          <Text color="gray.600" fontSize="lg">
            Create new projects and edit existing ones. Only the project maker can edit a project.
          </Text>
        </Box>

        {!isAuthenticated && (
          <Alert status="warning" borderRadius="lg">
            <AlertIcon />
            You need to log in to create a project or access the maker-only edit tab.
          </Alert>
        )}

        <HStack spacing={8} align="flex-start">
          <Card flex={2} shadow="xl">
            <CardHeader pb={0}>
              <Tabs index={tabIndex} onChange={setTabIndex} variant="soft-rounded" colorScheme="pueblo">
                <TabList>
                  <Tab>
                    <HStack spacing={2}>
                      <Icon as={FiPlus} />
                      <Text>Create Project</Text>
                    </HStack>
                  </Tab>
                  <Tab>
                    <HStack spacing={2}>
                      <Icon as={FiEdit2} />
                      <Text>Edit Project</Text>
                      <Badge colorScheme="pueblo" variant="subtle">
                        {myProjects.length}
                      </Badge>
                    </HStack>
                  </Tab>
                </TabList>
                <TabPanels pt={6}>
                  <TabPanel px={0}>
                    <ProjectForm
                      formData={createFormData}
                      setFormData={setCreateFormData}
                      loading={loadingCreate}
                      onSubmit={handleCreateSubmit}
                      submitLabel="Create Project"
                    />
                  </TabPanel>
                  <TabPanel px={0}>
                    {!isAuthenticated ? (
                      <Alert status="warning" borderRadius="lg">
                        <AlertIcon />
                        Log in with the account that created the project to edit it.
                      </Alert>
                    ) : loadingProjects ? (
                      <HStack py={8} justify="center" spacing={3}>
                        <Spinner color="pueblo.500" />
                        <Text color="gray.600">Loading your projects...</Text>
                      </HStack>
                    ) : myProjects.length === 0 ? (
                      <Alert status="info" borderRadius="lg">
                        <AlertIcon />
                        No maker-owned projects found for this account yet. Create one first, then it will appear here.
                      </Alert>
                    ) : (
                      <VStack spacing={5} align="stretch">
                        <Card bg="gray.50" border="1px solid" borderColor="gray.200">
                          <CardBody>
                            <VStack spacing={4} align="stretch">
                              <HStack justify="space-between" align="center">
                                <HStack spacing={2}>
                                  <Icon as={FiLock} color="pueblo.500" />
                                  <Text fontWeight="semibold" color="gray.800">
                                    Maker-Only Edit Access
                                  </Text>
                                </HStack>
                                <Badge colorScheme="green" variant="subtle">
                                  {myProjects.length} owned
                                </Badge>
                              </HStack>
                              <Text color="gray.600" fontSize="sm">
                                Only projects created by your account appear below, and the backend also blocks edits from any other user.
                              </Text>
                              <FormControl>
                                <FormLabel color="gray.700" fontWeight="medium">
                                  Select Project
                                </FormLabel>
                                <Select
                                  value={selectedProjectId}
                                  onChange={(e) => setSelectedProjectId(e.target.value)}
                                  bg="white"
                                >
                                  {myProjects.map((project) => (
                                    <option key={project.id} value={project.id}>
                                      {project.name}
                                    </option>
                                  ))}
                                </Select>
                              </FormControl>
                              {selectedProjectId && (
                                <HStack spacing={3} flexWrap="wrap">
                                  {myProjects
                                    .filter((project) => project.id === selectedProjectId)
                                    .map((project) => (
                                      <React.Fragment key={project.id}>
                                        <Badge colorScheme="blue" variant="subtle">
                                          {project.department || 'No department'}
                                        </Badge>
                                        <Badge colorScheme="orange" variant="subtle">
                                          {project.priority || 'medium'}
                                        </Badge>
                                        <Badge colorScheme="purple" variant="subtle">
                                          Maker: {project.created_by_name || project.created_by_email || 'Unknown'}
                                        </Badge>
                                      </React.Fragment>
                                    ))}
                                </HStack>
                              )}
                            </VStack>
                          </CardBody>
                        </Card>

                        <ProjectForm
                          formData={editFormData}
                          setFormData={setEditFormData}
                          loading={loadingUpdate}
                          onSubmit={handleUpdateSubmit}
                          submitLabel="Save Changes"
                          onDelete={handleDeleteSubmit}
                          loadingDelete={loadingDelete}
                        />
                      </VStack>
                    )}
                  </TabPanel>
                </TabPanels>
              </Tabs>
            </CardHeader>
          </Card>

          <Card flex={1} shadow="xl" display={{ base: 'none', lg: 'block' }}>
            <CardHeader>
              <Heading size="md" color="gray.800">
                Project Guide
              </Heading>
            </CardHeader>
            <CardBody>
              <VStack spacing={6} align="stretch">
                {projectTypes.map((type, index) => (
                  <HStack key={index} spacing={4} align="flex-start">
                    <Box bg={`${type.color.replace('.500', '.100')}`} color={type.color} p={2} borderRadius="lg">
                      <Icon as={type.icon} boxSize={5} />
                    </Box>
                    <VStack align="flex-start" spacing={1}>
                      <Text fontWeight="semibold" color="gray.800">
                        {type.title}
                      </Text>
                      <Text fontSize="sm" color="gray.600">
                        {type.description}
                      </Text>
                    </VStack>
                  </HStack>
                ))}

                <Divider />

                <Box>
                  <Text fontWeight="semibold" color="gray.700" mb={3}>
                    Tips for Better Optimization
                  </Text>
                  <VStack spacing={3} align="stretch">
                    <HStack spacing={3}>
                      <Icon as={FiCheck} color="green.500" boxSize={4} />
                      <Text fontSize="sm" color="gray.600">
                        Be specific about required skills and experience levels.
                      </Text>
                    </HStack>
                    <HStack spacing={3}>
                      <Icon as={FiCheck} color="green.500" boxSize={4} />
                      <Text fontSize="sm" color="gray.600">
                        Give each role a clear ownership description.
                      </Text>
                    </HStack>
                    <HStack spacing={3}>
                      <Icon as={FiCheck} color="green.500" boxSize={4} />
                      <Text fontSize="sm" color="gray.600">
                        Add constraints when the team mix has hard requirements.
                      </Text>
                    </HStack>
                  </VStack>
                </Box>

                <Divider />

                <Box>
                  <Text fontWeight="semibold" color="gray.700" mb={3}>
                    Maker Rule
                  </Text>
                  <VStack spacing={2} align="stretch">
                    <HStack spacing={3}>
                      <Icon as={FiLock} color="pueblo.500" boxSize={4} />
                      <Text fontSize="sm" color="gray.600">
                        The project creator is stored on the backend when a project is created.
                      </Text>
                    </HStack>
                    <HStack spacing={3}>
                      <Icon as={FiStar} color="pueblo.500" boxSize={4} />
                      <Text fontSize="sm" color="gray.600">
                        Edit access is checked in the UI and enforced again by the API.
                      </Text>
                    </HStack>
                  </VStack>
                </Box>
              </VStack>
            </CardBody>
          </Card>
        </HStack>
      </VStack>
    </Box>
  );
}
